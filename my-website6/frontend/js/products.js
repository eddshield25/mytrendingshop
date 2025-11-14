// Product management functionality

let products = [];

// Load products from API
async function loadProducts() {
    try {
        products = await apiRequest('/products');
        displayProducts(products);
    } catch (error) {
        showToast('Error loading products', 'error');
        console.error('Failed to load products:', error);
    }
}

// Display products in the grid
function displayProducts(productsToDisplay) {
    const productsGrid = document.getElementById('products-grid');
    productsGrid.innerHTML = '';
    
    if (productsToDisplay.length === 0) {
        productsGrid.innerHTML = '<p class="no-products" style="text-align: center; grid-column: 1 / -1; padding: 2rem;">No products found. Try a different filter.</p>';
        return;
    }
    
    productsToDisplay.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.innerHTML = `
            <img src="${product.image}" alt="${product.title}" class="product-image">
            <div class="product-info">
                <span class="product-source">${product.source}</span>
                <h3 class="product-title">${product.title}</h3>
                <p class="product-description">${product.description}</p>
                <div class="product-price">
                    ${formatPrice(product.price)}
                    ${product.originalPrice ? `<span class="original">${formatPrice(product.originalPrice)}</span>` : ''}
                </div>
                <div class="product-actions">
                    <button class="btn" onclick="viewProduct(${product.id})">View Details</button>
                    <a href="${product.affiliateLink}" target="_blank" class="btn btn-primary">Buy Now</a>
                </div>
            </div>
        `;
        productsGrid.appendChild(productCard);
    });
}

// View product details in modal
async function viewProduct(productId) {
    try {
        const product = await apiRequest(`/products/${productId}`);
        
        const modalContent = document.getElementById('modal-content');
        modalContent.innerHTML = `
            <img src="${product.image}" alt="${product.title}" style="width: 100%; border-radius: 8px; margin-bottom: 1rem;">
            <span class="product-source">${product.source}</span>
            <h2 style="margin: 0.5rem 0;">${product.title}</h2>
            <p>${product.description}</p>
            <div class="product-price" style="font-size: 1.5rem; margin: 1rem 0;">
                ${formatPrice(product.price)}
                ${product.originalPrice ? `<span class="original">${formatPrice(product.originalPrice)}</span>` : ''}
            </div>
            <div style="display: flex; gap: 1rem; margin: 1.5rem 0;">
                <div style="display: flex; align-items: center;">
                    <i class="fas fa-star" style="color: #f59e0b;"></i>
                    <span style="margin-left: 0.5rem;">${product.rating} (${product.reviewCount} reviews)</span>
                </div>
                <span style="background: #e2e8f0; padding: 0.3rem 0.7rem; border-radius: 20px; font-size: 0.8rem;">
                    ${product.category}
                </span>
            </div>
            <div style="display: flex; gap: 1rem;">
                <a href="${product.affiliateLink}" target="_blank" class="btn btn-primary" style="flex: 1; text-align: center;">
                    Buy Now
                </a>
                <button class="btn" onclick="addToFavorites(${product.id})" style="flex: 1;">
                    <i class="far fa-heart"></i> Add to Favorites
                </button>
            </div>
        `;
        
        document.getElementById('product-modal').classList.add('active');
    } catch (error) {
        showToast('Error loading product details', 'error');
    }
}

// Add product to favorites (placeholder function)
function addToFavorites(productId) {
    showToast('Product added to favorites!', 'success');
}

// Initialize products
function initProducts() {
    loadProducts();
    
    // Filter products
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            const filter = button.getAttribute('data-filter');
            
            // Update active filter button
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            
            // Filter products
            if (filter === 'all') {
                displayProducts(products);
            } else {
                const filteredProducts = products.filter(product => product.source === filter);
                displayProducts(filteredProducts);
            }
        });
    });
    
    // Close product modal
    document.getElementById('close-modal').addEventListener('click', () => {
        document.getElementById('product-modal').classList.remove('active');
    });
    
    // Close modal when clicking outside
    document.getElementById('product-modal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('product-modal')) {
            document.getElementById('product-modal').classList.remove('active');
        }
    });
}