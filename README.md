# MediSlot

## Task 5: caching and asynchronous reminders

### Doctor API cache

`GET /api/v1/doctors` uses NodeCache with a 60-second default TTL and the `doctors:all` key. A cache miss loads the existing doctor response data from MongoDB; a hit returns the same `{ success, data: { doctors } }` response shape. Responses identify the result with `X-Cache: MISS` or `X-Cache: HIT`. Updating a doctor deletes this cache entry.

The following timings were measured with six sequential HTTP requests to `http://localhost:5000/api/v1/doctors` on the local development machine. The backend had just started, so the first request began with an empty in-memory cache. Each measurement is end-to-end client time through reading the JSON response.

| Sequence | Request | Cache | Response time (ms) |
|---|---:|---|---:|
| Initial sequence | 1 | MISS | 54.254 |
| Initial sequence | 2 | HIT | 3.394 |
| Initial sequence | 3 | HIT | 1.489 |
| Initial sequence average | — | 1 MISS, 2 HIT | 19.712 |
| Subsequent sequence | 4 | HIT | 1.561 |
| Subsequent sequence | 5 | HIT | 1.635 |
| Subsequent sequence | 6 | HIT | 1.414 |
| Subsequent sequence average | — | 3 HIT | 1.537 |

Average response time is `(t1 + t2 + t3) / 3`. These are one local run; network, machine load, and MongoDB state affect timings, so they are not production benchmarks.

### Appointment reminder event

After an appointment is persisted, the API emits `appointment-booked` through the shared Node.js EventEmitter. A registered listener logs reminder start, waits asynchronously for two seconds, and logs completion. The booking response is not delayed while the listener runs. The listener catches processing errors so they do not terminate the server.

### Scaling to 10,000 concurrent users

- Run three stateless backend instances behind a load balancer. JWT authentication keeps request state out of individual instances.
- Replace process-local NodeCache with Redis so all instances share doctor data and cache invalidation.
- Replace the local EventEmitter with Redis Streams or RabbitMQ for distributed, durable reminder processing with retry support.
- Preserve the database-level unique doctor/date/time-slot index and use atomic booking operations; use MongoDB transactions where a booking must update multiple records. This prevents separate instances from accepting the same slot.
- These shared services and database constraints keep cache state, reminders, and booking correctness consistent as requests move between instances.
