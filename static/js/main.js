document.addEventListener('DOMContentLoaded', () => {
    const generateBtn = document.getElementById('generate-btn');
    const regenerateBtn = document.getElementById('regenerate-btn');
    const editBtn = document.getElementById('edit-btn');
    const orderBtn = document.getElementById('order-btn');
    
    const designPrompt = document.getElementById('design-prompt');
    const editPrompt = document.getElementById('edit-prompt');
    const canvasLoader = document.getElementById('canvas-loader');
    const previewEmpty = document.getElementById('preview-empty');
    
    const editSection = document.getElementById('edit-section');
    const orderSection = document.getElementById('order-section');
    const designImageCard = document.getElementById('design-image-card');
    const attributesOverlay = document.getElementById('attributes-overlay');
    const aiStats = document.getElementById('ai-stats');
    
    const designImage = document.getElementById('design-image');
    const designTitle = document.getElementById('design-title');
    
    const attrFabric = document.getElementById('attr-fabric');
    const attrFit = document.getElementById('attr-fit');
    const attrStyle = document.getElementById('attr-style');
    
    const aiConfidenceValue = document.getElementById('ai-confidence-value');
    const aiConfidenceBar = document.getElementById('ai-confidence-bar');
    
    const generationProgressContainer = document.getElementById('generation-progress-container');
    const generationProgressBar = document.getElementById('generation-progress-bar');
    
    const historyList = document.getElementById('history-list');
    const historyEmpty = document.getElementById('history-empty');
    
    const priceDisplay = document.getElementById('price-display');
    const quantityInput = document.getElementById('quantity-input');
    const sizeSelect = document.getElementById('size-select');
    
    const successModal = document.getElementById('success-modal');

    // Update price based on quantity
    quantityInput.addEventListener('input', () => {
        const qty = parseInt(quantityInput.value) || 1;
        const total = (qty * 150).toFixed(2);
        priceDisplay.textContent = `$${total}`;
    });

    async function generateDesign(prompt) {
        if (!prompt) {
            alert('Please enter a design description first.');
            return;
        }

        // Show loading state
        generateBtn.disabled = true;
        generateBtn.textContent = 'ANALYZING...';
        canvasLoader.classList.remove('hidden');
        previewEmpty.classList.add('hidden');
        generationProgressContainer.classList.remove('hidden');
        
        // Fake Progress Bar
        let progress = 0;
        const progressInterval = setInterval(() => {
            progress += Math.random() * 15;
            if (progress > 90) progress = 90;
            generationProgressBar.style.width = `${progress}%`;
        }, 300);

        try {
            const response = await fetch('/generate-design', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt })
            });
            const data = await response.json();

            clearInterval(progressInterval);
            generationProgressBar.style.width = '100%';
            setTimeout(() => generationProgressContainer.classList.add('hidden'), 500);

            if (data.success) {
                console.log("AI Data Received:", data);
                // Update UI
                if (designImage) designImage.src = data.image_url;
                if (designTitle) designTitle.textContent = prompt;
                
                if (attrFabric) attrFabric.textContent = data.params.pattern;
                if (attrFit) attrFit.textContent = data.params.fit;
                if (attrStyle) attrStyle.textContent = data.params.type;

                // Confidence
                if (aiConfidenceValue) aiConfidenceValue.textContent = `${data.confidence}%`;
                if (aiConfidenceBar) aiConfidenceBar.style.width = `${data.confidence}%`;
                if (aiStats) aiStats.classList.remove('hidden');

                // Show hidden sections
                if (editSection) editSection.classList.remove('hidden');
                if (orderSection) orderSection.classList.remove('hidden');
                if (designImageCard) designImageCard.classList.remove('hidden');
                if (attributesOverlay) attributesOverlay.classList.remove('hidden');
                if (regenerateBtn) regenerateBtn.classList.remove('hidden');

                // Update 3D scene
                if (window.renderDesign) {
                    console.log("Rendering 3D model with params:", data.params);
                    window.renderDesign(data.params);
                }

                // Update History (Client-side for immediate feedback)
                const hList = document.getElementById('history-list');
                const hEmpty = document.getElementById('history-empty');
                if (hEmpty) hEmpty.remove();
                if (hList) {
                    const historyItem = document.createElement('div');
                    historyItem.className = "flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-all border border-transparent hover:border-white/5 animate-fade-in";
                    historyItem.innerHTML = `
                        <img src="${data.image_url}" class="w-10 h-10 rounded object-cover">
                        <div class="flex-grow overflow-hidden">
                            <p class="text-[10px] font-bold truncate text-gray-300">${prompt}</p>
                            <p class="text-[8px] text-gray-500 uppercase">${data.params.type} • ${data.params.color}</p>
                        </div>
                    `;
                    hList.prepend(historyItem);
                }
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Failed to generate design. Please try again.');
        } finally {
            generateBtn.disabled = false;
            generateBtn.textContent = 'GENERATE DESIGN';
            canvasLoader.classList.add('hidden');
            generationProgressBar.style.width = '0%';
        }
    }

    generateBtn.addEventListener('click', () => generateDesign(designPrompt.value.trim()));
    regenerateBtn.addEventListener('click', () => generateDesign(designPrompt.value.trim()));

    // Edit Design
    editBtn.addEventListener('click', async () => {
        const prompt = editPrompt.value.trim();
        if (!prompt) return;

        editBtn.disabled = true;
        editBtn.textContent = 'UPDATING...';

        try {
            const response = await fetch('/edit-design', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ edit_prompt: prompt })
            });
            const data = await response.json();

            if (data.success) {
                attrFabric.textContent = data.metadata_update.fabric;
                // Since this is a simple edit for the prototype, we just tweak the mannequin
                if (window.renderDesign) window.renderDesign({ color: '#ec4899', type: 'jacket' });
                editPrompt.value = '';
            }
        } catch (error) {
            console.error('Error:', error);
        } finally {
            editBtn.disabled = false;
            editBtn.textContent = 'UPDATE DESIGN';
        }
    });

    // Place Order
    orderBtn.addEventListener('click', async () => {
        const orderData = {
            design_prompt: designPrompt.value,
            size: sizeSelect.value,
            quantity: quantityInput.value,
            price: 150
        };

        orderBtn.disabled = true;
        orderBtn.textContent = 'PROCESSING...';

        try {
            const response = await fetch('/place-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderData)
            });
            const data = await response.json();

            if (data.success) {
                successModal.classList.remove('hidden');
            }
        } catch (error) {
            console.error('Error:', error);
        } finally {
            orderBtn.disabled = false;
            orderBtn.textContent = 'PLACE ORDER';
        }
    });
});
