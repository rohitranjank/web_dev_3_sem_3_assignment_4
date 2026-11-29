const express = require("express");

const Note = require("../models/Note");

const { protect } = require("../middleware/authMiddleware");

const eventEmitter = require("../events/eventHandler");

const router = express.Router();


// Apply authentication to all note routes

router.use(protect);


// ================= CREATE NOTE =================

router.post("/", async (req, res) => {

    try {

        const { title, content } = req.body;

        if (!title || !content) {

            return res.status(400).json({
                message: "Title and content are required"
            });

        }

        const note = await Note.create({

            title,
            content,
            user: req.user.id

        });

        eventEmitter.emit("noteCreated", note);

        res.status(201).json({

            message: "Note created successfully",

            note

        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


// ================= GET ALL NOTES =================

router.get("/", async (req, res) => {

    try {

        const notes = await Note.find({
            user: req.user.id
        }).sort({ createdAt: -1 });

        res.json({

            message: "Notes fetched successfully",

            count: notes.length,

            notes

        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});


// ================= UPDATE NOTE =================

router.put("/:id", async (req, res) => {

    try {

        const { title, content } = req.body;

        const note = await Note.findOneAndUpdate(

            {
                _id: req.params.id,
                user: req.user.id
            },

            {
                title,
                content
            },

            {
                new: true,
                runValidators: true
            }

        );

        if (!note) {

            return res.status(404).json({
                message: "Note not found"
            });

        }

        res.json({

            message: "Note updated successfully",

            note

        });

    } catch (error) {

        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid note ID"
            });
        }

        res.status(500).json({
            message: error.message
        });

    }

});


// ================= DELETE NOTE =================

router.delete("/:id", async (req, res) => {

    try {

        const note = await Note.findOneAndDelete({

            _id: req.params.id,

            user: req.user.id

        });

        if (!note) {

            return res.status(404).json({
                message: "Note not found"
            });

        }

        res.json({

            message: "Note deleted successfully"

        });

    } catch (error) {

        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid note ID"
            });
        }

        res.status(500).json({
            message: error.message
        });

    }

});


module.exports = router;