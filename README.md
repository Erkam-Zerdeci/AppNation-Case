# Project Notes

## Environment & Meta
- **Node Version:** 26.15.0
- **Database:** MySQL 8.0.0
- **Redis:** 7-alpine
- **Time Spent:** ~8 hours
- **Setup:** Run docker compose --profile seed up to start the Docker containers with the seed script; seed data is generated in batches, with each batch recorded for the previous day at different timestamps.

## Quota Reservation Logic
To protect quota under concurrent requests, I implemented Redis-based pre-generation quota reserving logic. Using a Lua script, quota is reserved atomically before generation completes, and if generation fails, the quota is refunded. Additionally, to avoid reserving quota for cached responses, quota reservation is performed *after* the cache check.

## Known Gaps
- Error handling needs improvement.
- Logging should use a proper logger tool instead of `console.log`.
- In the event of a Redis failure, the quota system is prone to race conditions.

## Database Indexing

I chose the following composite index:

```sql
(userId, successful, createdAt DESC, id DESC, isCachedResult)

History Query:
-> Limit: 20 row(s)  (cost=5349 rows=20) (actual time=0.042..0.0576 rows=20 loops=1)
    -> Index lookup on User_Generation using user_generation_history_indx (userId='seeded_user_id', successful=1)  (cost=5349 rows=49885) (actual time=0.0409..0.0558 rows=20 loops=1)

Quota Qyuery:
-> Limit: 20 row(s)  (cost=860 rows=20) (actual time=15.2..15.2 rows=0 loops=1)
    -> Index lookup on User_Generation using user_generation_history_indx (userId='seeded_user_id', successful=1), with index condition: (User_Generation.isCachedResult = 1)  (cost=860 rows=49885) (actual time=15.2..15.2 rows=0 loops=1)
```

## Reasoning
I believe this index choice is optimal for the studies requirements. Using a composite index ensures that irrelevant data are directly filtered out. Furthermore, it supports both the history and quota check queries. While a dedicated index just for quota check would have been slightly faster for it, I believe the trade-off is not worth it, since it wouldn't be called frequently, and it would slow down write operations.

## Service Scale 
If Redis fails across multiple instances, the current fallback is prone to race conditions under concurrent requests because it checks database quota without reserving it until generation finishes. To prevent overages, we should add daily usage table with matching logic that I have used in Redis, creating unique index on (userId, dayDate) columns, and make the read and write operations in single query so it would run atomic.


## AI Usage
During this project, I used AI mostly for syntax support and brainstorming, and I coded almost all of the project myself. I also used it to review my code for possible bugs. Lastly, I got help from it with the dockerization of the project.