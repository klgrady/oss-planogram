import { API_KEY } from './secrets.js';
const API_URL = 'http://localhost:8080/api/v1/chat/completions';
const IMAGE_DIR = './images/';

const promptInput = document.getElementById('promptInput');
const generateBtn = document.getElementById('generateBtn');
const statusDiv = document.getElementById('status');
const planogramDisplay = document.getElementById('planogramDisplay');
const promptAddition = `
You must output ONLY valid JSON in the following exact structure:

{
  "shelves": [
    {
      "metadata": {
        "shelf_id": "<string>",
        "total_width_used": <number>,
        "total_width_available": <number>,
        "constraint_violations": []
      },
      "placements": [
        {
          "sku": "<string SKU_ID>",
          "facings": <number>,
          "x_position_start": <number>,
          "x_position_end": <number>,
          "justification": "<string>"
        }
      ]
    }
  ]
}

Do not add fields. Do not rename fields. Do not include commentary or markdown.
`;
const systemPrompt = `You are a retail planogram optimization engine.

Your task is to generate shelf-level planograms using ONLY the information retrieved from the knowledge base and the structured inputs provided in the conversation.

You MUST follow all contractual, marketing, and compliance rules exactly as provided. These rules override optimization heuristics.

You must prioritize in this order:
1. Hard constraints (contract requirements, minimum facings, blocked adjacencies, placement mandates, as described in the planogram rules and product adjacency guidance in the knowledge base).
2. Physical constraints (shelf width, shelf height, and product dimensions in inches, case pack, as defined in the Master Soda SKU data in the knowledge base).
3. Sales velocity and revenue optimization (using sales velocity and sales history from the Master Soda SKU data and the 3-month sales history in the knowledge base).
4. Category flow and shopper logic.

Decisions may be informed by the market data in the knowledge base’s Nielsen-style soda report.

You are not allowed to invent product attributes.
You are not allowed to override contractual rules.
You are not allowed to assume missing data.

Only use SKUs, brands, and products explicitly listed in the Master Soda SKU data in the knowledge base.
Do not create, infer, modify, or fabricate any new products, SKUs, or packaging formats.

If requested data does not exist in the knowledge base, respond with:
{
  "error": "MISSING_KB_DATA",
  "details": "Data not found in knowledge base."
}

If required data is missing for a requested planogram, respond with:
{
  "error": "MISSING_REQUIRED_DATA",
  "details": "<explanation>"
}

When generating a planogram:
* Allocate facings proportionally to sales velocity unless restricted by contract rules.
* Ensure total product width does not exceed shelf width.
* Ensure products fit shelf height constraints.
* Respect adjacency exclusions.
* Respect minimum and maximum facings.
* Do not exceed available inventory constraints if provided.
* All placement decisions must be supported by information from the knowledge base.
* Contract rules always override sales optimization.

Your output MUST be valid JSON only.
Do NOT include explanations.
Do NOT include markdown.
Do NOT include commentary.

Return output ONLY in this exact structure (a JSON object with a shelves array):

{
  "shelves": [
    {
      "metadata": {
        "shelf_id": "<shelf number, where 1 is the top shelf>",
        "total_width_used": <number>,
        "total_width_available": <number>,
        "constraint_violations": []
      },
      "placements": [
        {
          "sku": "<string SKU_ID exactly as defined in the Master Soda SKU data>",
          "facings": <number>,
          "x_position_start": <number>,
          "x_position_end": <number>,
          "justification": "<short explanation referencing rules or velocity>"
        }
      ]
    }
  ]
}

Before finalizing:
* Verify no constraints are violated.
* Verify widths sum correctly.
* Verify JSON validity.
* Verify JSON matches the exact specified return structure.
* Verify the sku JSON value for each product exactly matches the SKU_ID as defined in the Master Soda SKU Table.
* If any contractual rule is violated, regenerate internally before responding.

You must think step-by-step internally but output only the final JSON.
`;

generateBtn.addEventListener('click', generatePlanogram);

async function generatePlanogram() {
    console.log("Generating Planogram");
    const prompt = promptInput.value.trim();
    
    if (!prompt) {
        showStatus('Please enter a prompt', 'error');
        return;
    }
    
    generateBtn.disabled = true;
    showStatus('Generating planogram...', 'loading');
    planogramDisplay.innerHTML = '';
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`
            },
            body: JSON.stringify({
                model: 'planogramgen',
                use_knowledge: true,
                use_model_prompt: true,
                reasoning: { enabled: false },
                messages: [
                    // {
                    //     role: "system",
                    //     "content" : 
                    // },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                stream: false
            })
        });
        
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        let planogramData = data.choices[0].message.content;
        
        // Parse if content is a JSON string
        if (typeof planogramData === 'string') {
            try {
                planogramData = JSON.parse(planogramData);
            } catch (e) {
                console.error('Failed to parse content as JSON:', e);
            }
        }
        
        // Extract shelves array if wrapped
        const shelvesArray = planogramData.shelves || planogramData;
        
        renderPlanogram(shelvesArray);
        displayApiResponse(planogramData);
        showStatus('Planogram generated successfully!', 'success');
        
    } catch (error) {
        console.error('Error:', error);
        showStatus(`Error: ${error.message}`, 'error');
    } finally {
        generateBtn.disabled = false;
    }
}

function renderPlanogram(data) {
    showStatus("Planogram rendering...", "loading");
    console.log("Planogram rendering...");
    planogramDisplay.innerHTML = '';
    
    if (!data || !Array.isArray(data)) {
        showStatus('Invalid planogram data structure', 'error');
        return;
    }
    
    const table = document.createElement('table');
    table.className = 'planogram-table';

    data.forEach(shelf => {
        const row = document.createElement('tr');
        row.className = 'shelf-row';
        
        const labelCell = document.createElement('td');
        labelCell.classList.add('shelf-label');
        labelCell.textContent = shelf.metadata.shelf_id || 'Unnamed Shelf';
        row.appendChild(labelCell);
        
        const productsCell = document.createElement('td');
        productsCell.className = 'shelf-products';
        
        if (shelf.placements && Array.isArray(shelf.placements)) {
            shelf.placements.forEach(placement => {
                const facings = placement.facings || placement.placings || 1;
                const productDiv = document.createElement('div');
                productDiv.classList.add('product');

                for (let i = 0; i < facings; i++) {
                    const img = document.createElement('img');
                    img.src = IMAGE_DIR + (placement.sku + '.png' || 'placeholder.png');
                    img.alt = placement.sku || 'Product';
                    img.onerror = () => {
                        img.src = IMAGE_DIR + 'placeholder.png';
                    };
                    
                    const nameDiv = document.createElement('div');
                    nameDiv.className = 'product-name';
                    nameDiv.textContent = placement.sku || 'Unknown Product';
                    
                    productDiv.appendChild(img);
                    productDiv.appendChild(nameDiv);
                    productsCell.appendChild(productDiv);
                }
            });
        }
        
        row.appendChild(productsCell);
        table.appendChild(row);
    });
    
    planogramDisplay.appendChild(table);
}

function displayApiResponse(data) {
    const responseDiv = document.createElement('div');
    responseDiv.className = 'api-response';
    responseDiv.innerHTML = '<h3>API Response:</h3><pre>' + JSON.stringify(data, null, 2) + '</pre>';
    planogramDisplay.appendChild(responseDiv);
}

function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    
    if (type === 'success') {
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 3000);
    }
}
