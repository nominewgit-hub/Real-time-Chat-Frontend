# Chat interface demo

A chat window with scripted replies, built in plain JavaScript. It has no server and no AI: a keyword list picks each answer.

**[Open the live demo](https://nominewgit-hub.github.io/Real-time-Chat-Frontend/)**

![Chat window with a short conversation](docs/screenshot.png)

## What it does

- Send, copy, edit and delete messages, with undo after a delete
- Shows a typing indicator before each reply
- Keeps the conversation after a refresh, in your browser only
- Works with a keyboard and announces new messages to screen readers

## How it works

`script.js` compares your message with lists of keywords, matching whole words only, and picks a random reply from the matching group. Messages are added as text, never as HTML, so nobody can inject code through the chat.

## Run it

Download the files and open `index.html` in a browser. There is nothing to install.

## Next step

Connect it to a WebSocket server so two people can talk to each other.
