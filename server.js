const express = require("express");
const mongoose = require("mongoose");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

async function startServer() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/inventoryDB", {
      serverSelectionTimeoutMS: 5000
    });
    console.log("MongoDB Connected Successfully");

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
}

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    quantity: {
      type: Number,
      required: true,
      validate: {
        validator: function (v) {
          return Number.isFinite(v) && v > 0;
        },
        message: "Quantity must be a positive number"
      }
    },
    // Price in Indian Rupees (INR), stored as a number
    price: {
      type: Number,
      required: true,
      validate: {
        validator: function (v) {
          return Number.isFinite(v) && v > 0;
        },
        message: "Price must be positive (INR)"
      }
    },
    unit: { type: String, required: true, enum: ["kg", "number"] }
  },
  { timestamps: true }
);

// Optional: include human-readable INR price in JSON responses
productSchema.set("toJSON", {
  virtuals: true,
  transform: function (_doc, ret) {
    ret.priceFormatted = `₹${Number(ret.price).toFixed(2)}`;
    return ret;
  }
});

const Product = mongoose.model("Product", productSchema);

app.post("/add", async (req, res) => {
  try {
    const { name, quantity, price, unit } = req.body;
    const product = new Product({ name, quantity, price, unit });
    const saved = await product.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ message: "Failed to add product", error: error.message });
  }
});

app.get("/products", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch products", error: error.message });
  }
});

app.delete("/delete/:id", async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    res.status(400).json({ message: "Failed to delete product", error: error.message });
  }
});

app.put("/update/:id", async (req, res) => {
  try {
    const { name, quantity, price, unit } = req.body;
    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { name, quantity, price, unit },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: "Failed to update product", error: error.message });
  }
});

startServer();
