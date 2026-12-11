# SBG Wall: Deploy Your First Project, All on AWS

*By Ma'ajo Lawasanjo (@Maajolawasanjo), Technical Lead, AWS Student Builder Group, NUTM.*

**Goal:** by the end of this session, you will have a live public website hosted on AWS (S3), saving entries, reactions and tags to a real database (DynamoDB).

**Before you start**
- An AWS account (created before the session)
- A billing alarm or budget alert already set up
- Use **one Region** for everything. Pick the one nearest you and stick to it.
- Files: `index.html`, `styles.css`, `app.js` and `lambda_function.py`

---

## Level 1: Host your page on S3 (about 35 minutes)

### Step 1: Create a bucket
1. Open **S3**, then **Create bucket**.
2. Bucket name: something globally unique, for example `sbg-wall-yourname-2026`.
3. Under **Block Public Access settings**, **untick** "Block all public access" and tick the box acknowledging the warning. (This is only safe because the bucket holds a public website and nothing private.)
4. Choose **Create bucket**.

### Step 2: Upload your page
1. Open the bucket, choose **Upload**, add all three site files (`index.html`, `styles.css` and `app.js`), then **Upload**. The page needs all three to look and work correctly.

### Step 3: Turn on website hosting
1. Open the **Properties** tab and scroll to **Static website hosting**, then **Edit**.
2. Choose **Enable**, set **Index document** to `index.html`, then **Save changes**.

### Step 4: Allow public reading
1. Open the **Permissions** tab, then **Bucket policy**, then **Edit**.
2. Paste this, replacing `YOUR-BUCKET-NAME` with your own bucket name:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicRead",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::YOUR-BUCKET-NAME/*"
    }
  ]
}
```

3. **Save changes.**

### Step 5: Visit your site
1. Back in **Properties**, scroll to **Static website hosting** and open the **Bucket website endpoint**.
2. Sign the wall. In this mode entries live in your browser tab only, which is why we need Level 2.

**Checkpoint:** share your live link in the group chat.

> S3 website endpoints use **HTTP**, not HTTPS. For HTTPS you would put **CloudFront** in front (a good stretch task).

---

## Level 2: Make the wall remember (about 45 minutes)

### Step 1: Create the database (DynamoDB)
1. Open **DynamoDB**, then **Create table**.
2. Table name: `sbg-wall`
3. Partition key: `id` (type **String**)
4. Leave capacity on **On-demand**, then **Create table**.

### Step 2: Create the function (Lambda)
1. Open **Lambda**, then **Create function**, then **Author from scratch**.
2. Name: `sbg-wall-api`. Runtime: **Python 3.12** (or the latest offered).
3. Paste the contents of `lambda_function.py` into the editor and choose **Deploy**.
4. **Configuration**, then **Environment variables**: add `TABLE_NAME` = `sbg-wall`.
5. **Configuration**, then **Permissions**: open the role, choose **Add permissions**, then **Attach policies**, and attach **AmazonDynamoDBFullAccess** (fine for a class demo only; real projects grant access to one table).

### Step 3: Create the API (API Gateway)
1. Open **API Gateway**, then **Create API**, then **HTTP API**, then **Build**.
2. Add an integration: **Lambda**, and choose `sbg-wall-api`.
3. Add **three routes**, all pointing to that Lambda:
   - `GET /entries`
   - `POST /entries`
   - `POST /entries/{id}/react`
4. Open **CORS** and set:
   - Allowed origins: `*`
   - Allowed methods: `GET, POST, OPTIONS`
   - Allowed headers: `content-type`
5. Create the API, copy the **Invoke URL**, and add `/entries` to the end.

### Step 4: Connect the page and re-upload
1. In `app.js`, find `const API_URL = "";` near the top and paste your URL between the quotes.
2. In your S3 bucket, **upload `app.js` again** to replace the old one. (S3 does not rebuild automatically.)
3. Open your site and **hard refresh** (Ctrl+Shift+R) so the browser does not show the old copy.
4. Add an entry, then open the site on a friend's phone. You should see each other's entries and reactions.

---

## What the extras do

| Feature | How it works |
|---|---|
| Reactions 🔥 👏 💡 | Tap to add, tap again to undo. Counts are saved in DynamoDB and appear on everyone's screen within about 3 seconds. |
| Idea tags | Pick an area when you sign. Tap a tag at the top to filter. |
| Confetti | Fires when your entry is saved. |
| Spotlight | Picks a random builder to explain their idea. |
| Badges | 🥇 First to sign, ⚡ Quick three (next two), ⭐ Crowd favourite (most reactions). |
| Projector mode | Add `#big` to the end of the address, or press **Projector mode**. Large cards scroll automatically. |

---

## If something breaks

| Symptom | Likely cause |
|---|---|
| S3 page says **403 Forbidden** | Bucket policy missing, bucket name wrong in the policy, or Block Public Access still on |
| Wall will not load | Wrong `API_URL`, or `/entries` missing at the end |
| CORS error in the browser console | CORS not saved in API Gateway |
| Reactions fail but entries work | The `POST /entries/{id}/react` route is missing |
| Reactions add but will not undo | Your Lambda still has the old code. Paste the latest `lambda_function.py` and choose **Deploy**. |
| "Internal Server Error" | `TABLE_NAME` missing, or the Lambda role cannot reach DynamoDB. Check **CloudWatch Logs**. |
| Changes do not appear | You edited a file but did not re-upload it, or need a hard refresh |
| Page looks unstyled | `styles.css` was not uploaded to the same bucket as `index.html` |
| Entries vanish on refresh | `API_URL` is still empty (demo mode) |

---

## Clean up (do not skip)

Delete the **S3 bucket** (empty it first), **API Gateway API**, **Lambda function** and **DynamoDB table**, then check **Billing** to confirm nothing is still running.

**Stretch challenges:** put CloudFront in front for HTTPS, add a delete button, or restrict entries to one per name.
