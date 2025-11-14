const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'your-jwt-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('../frontend'));

// Data files
const PRODUCTS_FILE = path.join(__dirname, 'products.json');
const USERS_FILE = path.join(__dirname, 'users.json');

// Initialize data files
function initializeDataFiles() {
  if (!fs.existsSync(USERS_FILE)) {
    const defaultUsers = [
      {
        id: 1,
        username: 'admin',
        password: bcrypt.hashSync('password123', 10),
        role: 'admin',
        email: 'admin@affiliateshop.com'
      }
    ];
    fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2));
  }

  if (!fs.existsSync(PRODUCTS_FILE)) {
    const defaultProducts = [
      {
        id: 1,
        title: "Viral TikTok Hair Styler",
        description: "The hair tool that went viral on TikTok for creating perfect curls in minutes.",
        price: 1499.99,
        originalPrice: 1999.99,
        affiliateLink: "https://example.com/product1",
        source: "tiktok",
        category: "Beauty",
        image: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
        tags: ["hair", "styler", "beauty"],
        featured: true,
        rating: 4.5,
        reviewCount: 1247,
        status: "active"
      },
      {
        id: 2,
        title: "Amazon's Best-Selling Smart Watch",
        description: "Feature-packed smartwatch with health monitoring and long battery life.",
        price: 3999.99,
        originalPrice: 4999.99,
        affiliateLink: "https://example.com/product2",
        source: "amazon",
        category: "Electronics",
        image: "https://images.unsplash.com/photo-1544117519-31a4b719223d?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
        tags: ["smartwatch", "fitness", "tech"],
        featured: true,
        rating: 4.3,
        reviewCount: 3821,
        status: "active"
      }
    ];
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(defaultProducts, null, 2));
  }
}

// Auth middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid token' });
    }
    req.user = user;
    next();
  });
}

// Routes

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Auth routes
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  
  const users = JSON.parse(fs.readFileSync(USERS_FILE));
  const user = users.find(u => u.username === username);
  
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    }
  });
});

// Product routes
app.get('/api/products', (req, res) => {
  try {
    const { category, source, featured } = req.query;
    let products = JSON.parse(fs.readFileSync(PRODUCTS_FILE));
    
    // Filter products
    products = products.filter(p => p.status === 'active');
    
    if (category) {
      products = products.filter(p => p.category.toLowerCase() === category.toLowerCase());
    }
    
    if (source) {
      products = products.filter(p => p.source === source);
    }
    
    if (featured === 'true') {
      products = products.filter(p => p.featured);
    }
    
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching products' });
  }
});

app.get('/api/products/:id', (req, res) => {
  try {
    const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE));
    const product = products.find(p => p.id === parseInt(req.params.id));
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching product' });
  }
});

// Admin routes
app.get('/api/admin/products', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  
  try {
    const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE));
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching products' });
  }
});

app.post('/api/admin/products', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  
  try {
    const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE));
    const newProduct = {
      id: products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1,
      ...req.body,
      status: 'active',
      rating: 4.0 + Math.random(),
      reviewCount: Math.floor(Math.random() * 1000) + 100
    };
    
    products.push(newProduct);
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    
    res.status(201).json(newProduct);
  } catch (error) {
    res.status(500).json({ message: 'Error creating product' });
  }
});

app.put('/api/admin/products/:id', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  
  try {
    const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE));
    const productIndex = products.findIndex(p => p.id === parseInt(req.params.id));
    
    if (productIndex === -1) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    products[productIndex] = { ...products[productIndex], ...req.body };
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    
    res.json(products[productIndex]);
  } catch (error) {
    res.status(500).json({ message: 'Error updating product' });
  }
});

app.delete('/api/admin/products/:id', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  
  try {
    const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE));
    const productIndex = products.findIndex(p => p.id === parseInt(req.params.id));
    
    if (productIndex === -1) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    // Soft delete by changing status
    products[productIndex].status = 'inactive';
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting product' });
  }
});

// Bulk upload
app.post('/api/admin/products/bulk', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  
  try {
    const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE));
    const newProducts = req.body.products.map((product, index) => ({
      id: products.length > 0 ? Math.max(...products.map(p => p.id)) + index + 1 : index + 1,
      ...product,
      status: 'active',
      rating: 4.0 + Math.random(),
      reviewCount: Math.floor(Math.random() * 1000) + 100
    }));
    
    products.push(...newProducts);
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    
    res.status(201).json({ 
      message: `${newProducts.length} products added successfully`,
      products: newProducts 
    });
  } catch (error) {
    res.status(500).json({ message: 'Error bulk uploading products' });
  }
});

// Initialize and start server
initializeDataFiles();
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});