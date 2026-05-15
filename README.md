1. **Environment Setup**: 
   - Define your `MONGODB_URI` and `REDIS_URL` in the environment secrets.
   - If `REDIS_URL` is not provided, the app will automatically fall back to an in-memory `ioredis-mock` for testing.

2. **Development**:
   ```bash
   npm run dev
   ```
   The server will start on `http://localhost:3000`.

3. **Production Build**:
   ```bash
   npm run build
   ```

## 🛠 Tech Stack Choices

- **Backend**: Node.js (Express + TypeScript) for a scalable and type-safe server environment.
- **Main Database**: **MongoDB (Mongoose)** for persistent records of products and finalized orders (Source of Truth for settled data).
- **In-Memory Store**: **Redis (ioredis)** used for high-performance stock management and TTL-based reservations.
- **Frontend**: **React + Tailwind CSS** for a real-time monitoring dashboard to visualize stock movements.
- **Synchronization**: **Lua Scripts** to ensure atomic operations within Redis, preventing race conditions.

## 🔒 How Reservation Lock Works

To prevent multiple users from claiming the same unit of stock simultaneously, we use an **Atomic Reservation Pattern**:

1. When a user requests a reservation, the server executes a script on Redis.
2. **Atomicity**: The script checks if `available_stock >= requested_quantity` and decrements it in a single blocking operation. This ensures that even if 1,000 requests arrive at the exact same millisecond, Redis processes them one-by-one, making overselling physically impossible.
3. *Unique KEy*: A unique reservation key is created: `reservation:{productId}:{userId}:{quantity}`.
4. The key is set with a **10-minute TTL (Time-To-Live)**.

## ⏳ How Expiration Works

The system handles abandoned carts automatically to ensure stock isn't "trapped" forever:

1. **Redis TTL**: The reservation key naturally expires after 10 minutes.
2. **Keyspace Notifications**: The server listens to Redis `expired` events (`__keyevent@0__:expired`).
3. **Auto-Recovery**: When a reservation key expires, the server parses the `productId` and `quantity` from the expired key name and uses `INCRBY` to return those units back to the `available_stock` pool.
4. **Fairness**: This ensures that if a user reserves an item but never checks out, that item becomes available for another buyer automatically without manual intervention.
