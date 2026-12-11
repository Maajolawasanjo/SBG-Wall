# SBG Wall

A live "sign the wall" app for AWS Student Builder Group sessions. Members add their name and the first thing they want to build, react to each other's ideas, and watch the wall update in real time. The whole thing runs on AWS.

**Built by Ma'ajo Lawasanjo ([@Maajolawasanjo](https://github.com/Maajolawasanjo)), Technical Lead, AWS Student Builder Group, NUTM.**

## What's inside

| File | Job |
|---|---|
| `index.html` | Page structure |
| `styles.css` | Design |
| `app.js` | Behaviour (paste your API URL at the top) |
| `lambda_function.py` | Backend that runs in AWS Lambda |
| `HANDOUT.md` | Step-by-step deployment guide for the session |

## AWS services used

S3 (static website hosting), API Gateway (HTTP API), Lambda, DynamoDB, IAM and CloudWatch Logs.

## Deploy it

Follow `HANDOUT.md`. Level 1 hosts the page on S3 and Level 2 adds the backend.

## Make it yours

Fork it, change the colours, add features, and deploy your own copy. The MIT licence lets you do almost anything, with one condition: keep the copyright notice in `LICENSE` and the credit in the page footer. If you add something, add your own name next to mine as a contributor.
