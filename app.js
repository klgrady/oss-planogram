const API_URL = 'http://localhost:8080/api/chat/completions';
const IMAGE_DIR = './images/';

const promptInput = document.getElementById('promptInput');
const generateBtn = document.getElementById('generateBtn');
const statusDiv = document.getElementById('status');
const planogramDisplay = document.getElementById('planogramDisplay');

generateBtn.addEventListener('click', generatePlanogram);

async function generatePlanogram() {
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
            },
            body: JSON.stringify({
                model: 'llama2',
                messages: [
                    {
                        role: 'system',
                        content: 'You are a planogram generator. Return only valid JSON with this structure: {"shelves": [{"name": "Shelf Name", "products": [{"name": "Product Name", "image": "product.jpg", "quantity": 1}]}]}'
                    },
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
        const content = data.choices[0].message.content;
        
        // Parse the JSON response
        let planogramData;
        try {
            planogramData = JSON.parse(content);
        } catch (e) {
            // Try to extract JSON from markdown code blocks
            const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/) || content.match(/```([\s\S]*?)```/);
            if (jsonMatch) {
                planogramData = JSON.parse(jsonMatch[1]);
            } else {
                throw new Error('Invalid JSON response from API');
            }
        }
        
        renderPlanogram(planogramData);
        showStatus('Planogram generated successfully!', 'success');
        
    } catch (error) {
        console.error('Error:', error);
        showStatus(`Error: ${error.message}`, 'error');
    } finally {
        generateBtn.disabled = false;
    }
}

function renderPlanogram(data) {
    planogramDisplay.innerHTML = '';
    
    if (!data.shelves || !Array.isArray(data.shelves)) {
        showStatus('Invalid planogram data structure', 'error');
        return;
    }
    
    data.shelves.forEach(shelf => {
        const shelfDiv = document.createElement('div');
        shelfDiv.className = 'shelf';
        
        const shelfTitle = document.createElement('div');
        shelfTitle.className = 'shelf-title';
        shelfTitle.textContent = shelf.name || 'Unnamed Shelf';
        shelfDiv.appendChild(shelfTitle);
        
        const productsDiv = document.createElement('div');
        productsDiv.className = 'products';
        
        if (shelf.products && Array.isArray(shelf.products)) {
            shelf.products.forEach(product => {
                const quantity = product.quantity || 1;
                
                for (let i = 0; i < quantity; i++) {
                    const productDiv = document.createElement('div');
                    productDiv.className = 'product';
                    
                    const img = document.createElement('img');
                    img.src = IMAGE_DIR + (product.image || 'placeholder.jpg');
                    img.alt = product.name || 'Product';
                    img.onerror = () => {
                        img.src = IMAGE_DIR + 'placeholder.jpg';
                    };
                    
                    const nameDiv = document.createElement('div');
                    nameDiv.className = 'product-name';
                    nameDiv.textContent = product.name || 'Unknown Product';
                    
                    productDiv.appendChild(img);
                    productDiv.appendChild(nameDiv);
                    productsDiv.appendChild(productDiv);
                }
            });
        }
        
        shelfDiv.appendChild(productsDiv);
        planogramDisplay.appendChild(shelfDiv);
    });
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
