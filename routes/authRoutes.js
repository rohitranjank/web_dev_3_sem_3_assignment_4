const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const { protect } = require("../middleware/authMiddleware");

const eventEmitter = require("../events/eventHandler");

const router = express.Router();


// ================= SIGNUP =================

router.post("/signup", async (req, res) => {

    try {

        const { name, email, password } = req.body;

        if (!name || !email || !password) {

            return res.status(400).json({
                message: "All fields are required"
            });

        }

        if (password.length < 6) {

            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });

        }

        const existingUser = await User.findOne({
            email: email.toLowerCase()
        });

        if (existingUser) {

            return res.status(409).json({
                message: "User already exists"
            });

        }

        // Hash Password

        const hashedPassword = await bcrypt.hash(password, 10);

        // Create User

        const user = await User.create({

            name,
            email,
            password: hashedPassword

        });

        // Trigger Event

        eventEmitter.emit("userRegistered", user);

        res.status(201).json({

            message: "User registered successfully",

            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }

        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


// ================= LOGIN =================

router.post("/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        if (!email || !password) {

            return res.status(400).json({
                message: "Email and password are required"
            });

        }

        const user = await User.findOne({
            email: email.toLowerCase()
        });

        if (!user) {

            return res.status(401).json({
                message: "Invalid email or password"
            });

        }

        // Compare Password

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {

            return res.status(401).json({
                message: "Invalid email or password"
            });

        }

        // Generate JWT

        const token = jwt.sign(

            {
                id: user._id.toString(),
                role: user.role
            },

            process.env.JWT_SECRET,

            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }

        );

        // Trigger Event

        eventEmitter.emit("userLoggedIn", user);

        res.json({

            message: "Login successful",

            token,

            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }

        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


// ================= PROTECTED PROFILE =================

router.get("/profile", protect, async (req, res) => {

    try {

        const user = await User.findById(req.user.id)
            .select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({

            message: "Access granted",

            user

        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


// ================= ADMIN ROUTE =================

router.get("/admin/users", protect, async (req, res) => {

    const { adminOnly } = require("../middleware/authMiddleware");

    adminOnly(req, res, async () => {

        try {

            const users = await User.find()
                .select("-password");

            res.json({
                message: "Admin access granted",
                users
            });

        } catch (error) {

            res.status(500).json({
                message: error.message
            });

        }

    });

});


module.exports = router;