const IMAGE_DIR = './images/';

const jsonInput = document.getElementById('jsonInput');
const renderBtn = document.getElementById('renderBtn');
const statusDiv = document.getElementById('status');
const planogramDisplay = document.getElementById('planogramDisplay');

renderBtn.addEventListener('click', renderFromJson);

function renderFromJson() {
    console.log("Rendering from JSON");
    const jsonText = jsonInput.value.trim();
    
    if (!jsonText) {
        showStatus('Please paste JSON data', 'error');
        return;
    }
    
    renderBtn.disabled = true;
    showStatus('Rendering planogram...', 'loading');
    planogramDisplay.innerHTML = '';
    
    try {
        let planogramData = JSON.parse(jsonText);
        
        // Extract shelves array if wrapped
        const shelvesArray = planogramData.shelves || planogramData;
        
        renderPlanogram(shelvesArray);
        displayApiResponse(planogramData);
        showStatus('Planogram rendered successfully!', 'success');
        
    } catch (error) {
        console.error('Error:', error);
        showStatus(`Error: ${error.message}`, 'error');
    } finally {
        renderBtn.disabled = false;
    }
}

function renderPlanogram(data) {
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
        labelCell.className = 'shelf-label';
        labelCell.textContent = (shelf.metadata && shelf.metadata.shelf_id) || shelf.shelf_id || 'Unnamed Shelf';
        row.appendChild(labelCell);
        
        const productsCell = document.createElement('td');
        productsCell.className = 'shelf-products';
        
        if (shelf.placements && Array.isArray(shelf.placements)) {
            shelf.placements.forEach(placement => {
                const facings = placement.facings || placement.placings || 1;
                
                for (let i = 0; i < facings; i++) {
                    const productDiv = document.createElement('div');
                    productDiv.className = 'product';
                    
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
    responseDiv.innerHTML = '<h3>Parsed JSON:</h3><pre>' + JSON.stringify(data, null, 2) + '</pre>';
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
