export const RESERVE_QUOTA_LUA = `
local key = KEYS[1]
local dbCount, limit, ttl = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
if redis.call("EXISTS", key) == 0 then
    if dbCount < 0 then
        return -2
    end
    redis.call("SET", key, dbCount, "EX", ttl)
end

local current = tonumber(redis.call("GET", key))

if current >= limit then
    return -1
end

return redis.call("INCR", key)
`;

export const REFUND_QUOTA_LUA = `
local key = KEYS[1]

if redis.call("EXISTS", key) == 0 then
    return 0;
end

local current = tonumber(redis.call("GET", key))

if current > 0 then
    return redis.call("DECR", key)
end
`;