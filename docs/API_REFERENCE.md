# FeedbackFlow — REST API Reference

> **Base URL (Development):** `http://localhost:3000/api`
> **Authentication:** None required (internal tool). Configure Supabase RLS for production hardening.
> **Content-Type:** `application/json`

---

## Endpoints

### `POST /api/feedback`

Ingest a new customer feedback message. Automatically triggers AI analysis (sentiment, categories, priority, summary, reply draft) before persisting the record.

#### Request Body

```json
{
  "customer_name": "Sarah Jenkins",
  "email":         "sarah@techcorp.io",
  "message":       "The CSV export crashes every time with a 500 error. This is urgent."
}
```

| Field           | Type   | Required | Constraints              |
|-----------------|--------|----------|--------------------------|
| `customer_name` | string | ✅       | Min 2 characters         |
| `email`         | string | ✅       | Valid email format       |
| `message`       | string | ✅       | Min 5 characters         |

#### Response `201 Created`

```json
{
  "id":              "mock-id-1716789012345-abc123",
  "created_at":      "2026-05-31T04:00:00.000Z",
  "customer_name":   "Sarah Jenkins",
  "email":           "sarah@techcorp.io",
  "message":         "The CSV export crashes every time with a 500 error. This is urgent.",
  "sentiment":       "negative",
  "sentiment_score": 0.08,
  "categories":      ["Bug Report", "Complaint"],
  "priority":        "high",
  "summary":         "Critical CSV export crash causing urgent operational disruption.",
  "suggested_reply": "Dear Sarah,\n\nI sincerely apologise...",
  "status":          "open"
}
```

#### Error Responses

| Status | Cause                             |
|--------|-----------------------------------|
| `400`  | Validation failed (missing fields, invalid email) |
| `500`  | AI analysis or database write failure |

---

### `GET /api/feedback`

Retrieve all feedback records, sorted by `created_at` descending (newest first).

#### Response `200 OK`

```json
[
  { "id": "...", "customer_name": "...", ... },
  { "id": "...", "customer_name": "...", ... }
]
```

---

### `GET /api/feedback/:id`

Retrieve a single feedback record by ID.

#### Path Parameters

| Parameter | Type   | Description                |
|-----------|--------|----------------------------|
| `id`      | string | Feedback record identifier |

#### Response `200 OK`

```json
{
  "id":              "mock-id-1",
  "customer_name":   "Sarah Jenkins",
  "sentiment":       "negative",
  ...
}
```

#### Error Responses

| Status | Cause                |
|--------|----------------------|
| `404`  | Record not found     |
| `500`  | Database read failure|

---

### `PATCH /api/feedback/:id`

Update one or more fields of an existing feedback record. Commonly used to:
- Change `status` (Open → Processing → Resolved)
- Save an edited `suggested_reply` draft

#### Request Body (partial update)

```json
{
  "status": "resolved"
}
```

```json
{
  "suggested_reply": "Dear Sarah,\n\nThank you for your patience..."
}
```

| Field             | Type                                       |
|-------------------|--------------------------------------------|
| `status`          | `"open"` \| `"processing"` \| `"resolved"` |
| `suggested_reply` | string                                     |
| Any `Feedback` field | (partial updates are fully supported)  |

#### Response `200 OK`

Returns the complete updated record.

---

### `DELETE /api/feedback/:id`

Permanently delete a feedback record.

#### Response `200 OK`

```json
{ "success": true }
```

---

### `POST /api/seed`

Reset the database and populate it with 26 high-fidelity pre-analysed sample feedback records spanning all sentiment types, categories, and priority levels.

> ⚠️ **Warning:** This operation clears all existing records before inserting the seed data.

#### Response `200 OK`

```json
{
  "success": true,
  "message": "Successfully seeded database with 26 records.",
  "count":   26,
  "data":    [ { ... }, { ... } ]
}
```

---

## Data Types

### `Feedback`

```typescript
interface Feedback {
  id:               string;           // UUID (Supabase) or mock-id-* (in-memory)
  created_at:       string;           // ISO 8601 timestamp
  customer_name:    string;
  email:            string;
  message:          string;
  sentiment:        "positive" | "negative" | "neutral";
  sentiment_score:  number;           // 0.0 – 1.0
  categories:       string[];         // Multi-label array
  priority:         "high" | "medium" | "low";
  summary:          string;
  suggested_reply:  string;
  status:           "open" | "processing" | "resolved";
}
```

### Category Values

| Value              | Description                                        |
|--------------------|----------------------------------------------------|
| `"Bug Report"`     | Technical malfunction or system error              |
| `"Feature Request"`| Request for new functionality or integration       |
| `"Complaint"`      | Expressed frustration or dissatisfaction           |
| `"Praise"`         | Positive feedback and appreciation                 |
| `"Question"`       | Information or support request                     |
| `"Other"`          | Does not fit any defined category                  |

---

## Integration Example

```bash
# Submit a new feedback ticket
curl -X POST http://localhost:3000/api/feedback \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "Yuki Tanaka",
    "email": "yuki@company.jp",
    "message": "The AI categorisation accuracy is incredible. Saved our team hours every week!"
  }'

# Fetch all tickets
curl http://localhost:3000/api/feedback

# Update status of a ticket
curl -X PATCH http://localhost:3000/api/feedback/mock-id-1 \
  -H "Content-Type: application/json" \
  -d '{ "status": "resolved" }'
```
