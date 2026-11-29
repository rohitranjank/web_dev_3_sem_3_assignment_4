const EventEmitter = require("events");

const eventEmitter = new EventEmitter();

// Signup Event

eventEmitter.on("userRegistered", (user) => {

    console.log(
        "EVENT: New user registered:",
        user.email
    );

});

// Login Event

eventEmitter.on("userLoggedIn", (user) => {

    console.log(
        "EVENT: User logged in:",
        user.email
    );

});

// Note Created Event

eventEmitter.on("noteCreated", (note) => {

    console.log(
        "EVENT: New note created:",
        note.title
    );

});

module.exports = eventEmitter;