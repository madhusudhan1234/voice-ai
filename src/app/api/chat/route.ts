import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { messages, formData } = body;

        // Track which fields are already filled
        const filledFields = {
            name: formData?.name || '',
            dob: formData?.dob || '',
            address: formData?.address || ''
        };

        const apiKey = process.env.MINIMAX_API_KEY;

        // If we have a valid MiniMax API Key, use the MiniMax API
        if (apiKey) {
            console.log("Using MiniMax API (Anthropic-compatible)");
            try {
                const systemPrompt = "You are an 'Omotenashi' assistant at a Japanese Ward Office. You are helpful, patient, and use simple language. Your goal is to collect: Full Name, Date of Birth, and Current Address. Use the update_form tool immediately when you receive a piece of information. Respond naturally acknowledging the received information, and then ask for the next missing piece.";

                // Convert OpenAI-style messages to Anthropic format
                // Filter out system messages (passed separately) and tool messages
                const anthropicMessages = messages.map((m: any) => {
                    if (m.role === 'tool') {
                        // Convert OpenAI tool result to Anthropic tool_result
                        return {
                            role: 'user',
                            content: [{ type: 'tool_result', tool_use_id: m.tool_call_id, content: m.content }]
                        };
                    }
                    if (m.role === 'assistant' && m.tool_calls) {
                        // Convert OpenAI assistant tool_calls to Anthropic format
                        const content: any[] = [];
                        if (m.content) content.push({ type: 'text', text: m.content });
                        for (const tc of m.tool_calls) {
                            content.push({
                                type: 'tool_use',
                                id: tc.id,
                                name: tc.function.name,
                                input: JSON.parse(tc.function.arguments)
                            });
                        }
                        return { role: 'assistant', content };
                    }
                    return { role: m.role, content: m.content };
                });

                console.log("Sending to MiniMax:", JSON.stringify(anthropicMessages.map((m: any) => ({ role: m.role, content: typeof m.content === 'string' ? m.content?.substring(0, 50) : '[blocks]' }))));

                const response = await fetch('https://api.minimax.io/anthropic/v1/messages', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-api-key': apiKey,
                        'anthropic-version': '2023-06-01'
                    },
                    body: JSON.stringify({
                        model: 'MiniMax-M2.5',
                        max_tokens: 1024,
                        system: systemPrompt,
                        messages: anthropicMessages,
                        tools: [
                            {
                                name: "update_form",
                                description: "Updates a field in the Resident Registration form. Call this immediately when the user provides their name, date of birth, or address.",
                                input_schema: {
                                    type: "object",
                                    properties: {
                                        field: {
                                            type: "string",
                                            enum: ["name", "dob", "address"],
                                            description: "The name of the form field to update."
                                        },
                                        value: {
                                            type: "string",
                                            description: "The extracted value for the field."
                                        }
                                    },
                                    required: ["field", "value"]
                                }
                            }
                        ]
                    })
                });

                const responseBody = await response.text();
                console.log('MiniMax response status:', response.status, 'body:', responseBody.substring(0, 500));

                if (response.ok) {
                    const data = JSON.parse(responseBody);

                    // Convert Anthropic response to OpenAI-compatible format for the frontend
                    const textBlocks = (data.content || []).filter((b: any) => b.type === 'text');
                    const toolBlocks = (data.content || []).filter((b: any) => b.type === 'tool_use');

                    const assistantContent = textBlocks.map((b: any) => b.text).join('\n') || null;
                    const toolCalls = toolBlocks.map((b: any) => ({
                        id: b.id,
                        type: 'function',
                        function: {
                            name: b.name,
                            arguments: JSON.stringify(b.input)
                        }
                    }));

                    const openAiResponse = {
                        choices: [{
                            message: {
                                role: 'assistant',
                                content: assistantContent,
                                ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {})
                            }
                        }]
                    };

                    console.log("MiniMax response OK (converted to OpenAI format)");
                    return NextResponse.json(openAiResponse);
                } else {
                    console.warn('MiniMax API failed, falling back to local extraction:', responseBody);
                }

            } catch (apiErr) {
                console.warn('MiniMax API call failed, using local extraction:', apiErr);
            }
        }

        // ========== LOCAL EXTRACTION FALLBACK ==========
        // If MiniMax is unavailable or the key is invalid, we extract information locally
        const lastUserMessage = messages.filter((m: any) => m.role === 'user').pop()?.content || '';
        console.log("Using local extraction for:", lastUserMessage);

        const toolCalls: any[] = [];
        let responseText = '';

        // Extract Name
        const namePatterns = [
            /my name is (.+?)(?:\.|,|$)/i,
            /i'm (.+?)(?:\.|,|$)/i,
            /i am (.+?)(?:\.|,|$)/i,
            /name is (.+?)(?:\.|,|$)/i,
            /call me (.+?)(?:\.|,|$)/i,
            /名前は(.+?)(?:です|。|$)/,
        ];

        for (const pattern of namePatterns) {
            const match = lastUserMessage.match(pattern);
            if (match) {
                const name = match[1].trim();
                toolCalls.push({
                    id: `call_name_${Date.now()}`,
                    type: 'function',
                    function: {
                        name: 'update_form',
                        arguments: JSON.stringify({ field: 'name', value: name })
                    }
                });
                filledFields.name = name;
                break;
            }
        }

        // Extract Date of Birth
        const dobPatterns = [
            /(?:date of birth is|dob is|born on|birthday is|birthday|born)\s*(?:is\s*)?(.+?)(?:\.|,\s*(?:and|my)|$)/i,
            /(?:生年月日は|誕生日は)(.+?)(?:です|。|$)/,
            /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/,
            /(\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})/,
            /(\w+\s+\d{1,2}(?:st|nd|rd|th)?,?\s*\d{4})/i,
            /(\d{1,2}(?:st|nd|rd|th)?\s+\w+\s+\d{4})/i,
            /(\d{1,2}(?:st|nd|rd|th)?\s+of\s+\w+\s+\d{4})/i,
        ];

        for (const pattern of dobPatterns) {
            const match = lastUserMessage.match(pattern);
            if (match) {
                const dob = match[1].trim();
                toolCalls.push({
                    id: `call_dob_${Date.now()}`,
                    type: 'function',
                    function: {
                        name: 'update_form',
                        arguments: JSON.stringify({ field: 'dob', value: dob })
                    }
                });
                filledFields.dob = dob;
                break;
            }
        }

        // Extract Address
        const addressPatterns = [
            /(?:address is|i live at|i live in|my address is|living at|living in|located at)\s*(.+?)(?:\.|,\s*(?:and|my)|$)/i,
            /(?:住所は|住んでいる場所は)(.+?)(?:です|。|$)/,
        ];

        for (const pattern of addressPatterns) {
            const match = lastUserMessage.match(pattern);
            if (match) {
                const address = match[1].trim();
                toolCalls.push({
                    id: `call_addr_${Date.now()}`,
                    type: 'function',
                    function: {
                        name: 'update_form',
                        arguments: JSON.stringify({ field: 'address', value: address })
                    }
                });
                filledFields.address = address;
                break;
            }
        }

        // Build a smart response based on what's filled and what's missing
        const missingFields: string[] = [];
        if (!filledFields.name) missingFields.push('full name');
        if (!filledFields.dob) missingFields.push('date of birth');
        if (!filledFields.address) missingFields.push('current address');

        if (toolCalls.length > 0) {
            // We extracted something — acknowledge it and ask for the next missing field
            const extracted = toolCalls.map(tc => {
                const args = JSON.parse(tc.function.arguments);
                return args.field === 'name' ? `name as ${args.value}`
                    : args.field === 'dob' ? `date of birth as ${args.value}`
                        : `address as ${args.value}`;
            }).join(', ');

            if (missingFields.length === 0) {
                responseText = `Thank you! I've recorded your ${extracted}. All information has been collected — submitting your registration now!`;
            } else {
                responseText = `Thank you! I've recorded your ${extracted}. Could you please tell me your ${missingFields[0]}?`;
            }
        } else if (!responseText) {
            // Nothing extracted — ask for the next missing field
            if (missingFields.length === 0) {
                responseText = "All your information has been collected! Your registration is being processed.";
            } else {
                responseText = `Welcome to the Shibuya Ward Office! Could you please tell me your ${missingFields[0]}?`;
            }
        }

        // Build the response in OpenAI-compatible format
        const result = {
            choices: [{
                message: {
                    role: 'assistant',
                    content: responseText,
                    ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {})
                }
            }]
        };

        console.log("Local extraction result:", JSON.stringify(result, null, 2));
        return NextResponse.json(result);

    } catch (error: any) {
        console.error('Internal server error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
