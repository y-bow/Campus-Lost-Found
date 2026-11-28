# Postman API test results

Executed: 2026-11-28  
Target: `https://campus-lost-found-0igu.onrender.com/api`  
Runner: Newman 6.2.3 (Postman CLI), using `Campus-Lost-Found.postman_collection.json` and `Campus-Lost-Found.postman_environment.json`.

Summary: **15 requests executed, 29 assertions, 0 failures.** Tokens and generated test emails are intentionally omitted from this report.

| # | Test case | Method | Endpoint | Expected | Observed | Result |
|---:|---|---|---|---|---|---|
| 01 | Register user A succeeds | POST | `/auth/register` | `201` + token | `201` + token | Pass |
| 02 | Duplicate email is rejected | POST | `/auth/register` | `409 EMAIL_IN_USE` | `409 EMAIL_IN_USE` | Pass |
| 03 | Login user A succeeds | POST | `/auth/login` | `200` + token | `200` + token | Pass |
| 04 | Wrong password is rejected | POST | `/auth/login` | `401 INVALID_CREDENTIALS` | `401 INVALID_CREDENTIALS` | Pass |
| 05 | Non-campus email is rejected | POST | `/auth/login` | `422 VALIDATION_ERROR` | `422 VALIDATION_ERROR` | Pass |
| 06 | Create item as user A | POST | `/items` | `201` + item id | `201` + item id | Pass |
| 07 | Search and filter items | GET | `/items?q=...&category=electronics&type=lost` | `200` + matching items | `200` + matching items | Pass |
| 08 | Retrieve one item | GET | `/items/:id` | `200` + owner details | `200` + owner details | Pass |
| 09 | Update item as owner | PATCH | `/items/:id` | `200` + updated title | `200` + updated title | Pass |
| 10 | Register user B | POST | `/auth/register` | `201` + token | `201` + token | Pass |
| 11 | Unauthorized edit is forbidden | PATCH | `/items/:id` | `403 FORBIDDEN` | `403 FORBIDDEN` | Pass |
| 12 | Submit claim as user B | POST | `/items/:id/claims` | `201` + claim id | `201` + claim id | Pass |
| 13 | Approve claim as owner | PATCH | `/claims/:id/status` | `200`, claim approved, item resolved | `200`, claim approved, item resolved | Pass |
| 14 | Invalid item input is rejected | POST | `/items` | `422 VALIDATION_ERROR` | `422 VALIDATION_ERROR` | Pass |
| 15 | Cleanup test item | DELETE | `/items/:id` | `200` | `200` | Pass |

The generated test item was deleted by case 15. The generated test users were removed from the database after this run.
