# Data Caching Implementation Guide

## ✅ What's Already Implemented

### Dashboard (app/(tabs)/index.tsx)
- **Cache Duration**: 2 minutes
- **Cache Key**: `'dashboard'`
- **Features**:
  - Instant load from cache on navigation
  - Pull-to-refresh forces fresh data
  - Auto-expires after 2 minutes
  - Stores: stats, alerts, activities, unread count

## 🚀 How to Implement on Other Screens

### Step 1: Import the hook
```typescript
import { useDataCache } from '@/contexts/DataCacheContext';
```

### Step 2: Use in component
```typescript
const { getCachedData, setCachedData, isCacheValid } = useDataCache();
```

### Step 3: Check cache before fetching
```typescript
const loadData = async (forceRefresh: boolean = false) => {
  // Define cache duration (in milliseconds)
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  // Check cache first
  if (!forceRefresh && isCacheValid('my-cache-key', CACHE_DURATION)) {
    const cached = getCachedData<MyDataType>('my-cache-key');
    if (cached?.data) {
      setMyData(cached.data);
      setLoading(false);
      return; // Exit early, use cached data
    }
  }

  // Fetch fresh data if cache miss or expired
  try {
    const data = await myApiCall();
    setMyData(data);

    // Save to cache
    setCachedData('my-cache-key', data);
  } catch (error) {
    console.error(error);
  } finally {
    setLoading(false);
  }
};
```

### Step 4: Force refresh on pull-to-refresh
```typescript
const onRefresh = useCallback(async () => {
  setRefreshing(true);
  await loadData(true); // Pass true to bypass cache
  setRefreshing(false);
}, []);
```

## 📋 Recommended Cache Durations

| Screen | Duration | Reason |
|--------|----------|--------|
| Dashboard | 2 minutes | Frequently changing data |
| Vehicles List | 5 minutes | Relatively stable |
| Work Orders | 3 minutes | Changes moderately |
| Profile | 10 minutes | Rarely changes |
| Notifications | 1 minute | Need fresh data |
| Scan History | 5 minutes | Historical data |

## 🎯 Screens to Implement

### High Priority:
1. ✅ **Dashboard** - Done!
2. **Vehicles List** (`app/(tabs)/vehicles.tsx`)
3. **Work Orders** (`app/(tabs)/work-orders.tsx`)
4. **Notifications** (`app/notifications.tsx`)

### Medium Priority:
5. **Profile** (`app/(tabs)/profile.tsx`)
6. Vehicle Details (if exists)
7. Work Order Details (if exists)

## 💡 Pro Tips

1. **Use different cache keys for different data**:
   - `'dashboard'`, `'vehicles'`, `'work-orders'`, etc.

2. **Invalidate cache when data changes**:
   ```typescript
   const { invalidateCache } = useDataCache();

   // After creating/updating/deleting
   invalidateCache('vehicles'); // Refresh next time
   ```

3. **Invalidate all caches on logout**:
   ```typescript
   const { invalidateAll } = useDataCache();
   await logout();
   invalidateAll(); // Clear all cached data
   ```

4. **Show cached data immediately**:
   - Don't show loading spinner if cache exists
   - Load from cache first, then fetch in background
   - Update UI when fresh data arrives

## 🔧 Advanced: Background Refresh

For even better UX, show cached data immediately and fetch in background:

```typescript
const loadData = async (forceRefresh: boolean = false) => {
  const CACHE_DURATION = 5 * 60 * 1000;

  // ALWAYS load from cache first (instant UI)
  const cached = getCachedData<MyDataType>('my-key');
  if (cached?.data) {
    setMyData(cached.data);
    setLoading(false);
  }

  // Then fetch fresh data if needed
  if (forceRefresh || !isCacheValid('my-key', CACHE_DURATION)) {
    try {
      const freshData = await myApiCall();
      setMyData(freshData);
      setCachedData('my-key', freshData);
    } catch (error) {
      // Keep cached data on error
      console.error(error);
    }
  }
};
```

## ✨ Benefits

- ⚡ **Instant navigation** - No loading spinners on repeat visits
- 📱 **Better UX** - App feels native and responsive
- 🔋 **Battery savings** - Fewer network requests
- 📊 **Reduced API calls** - Lower server load
- 🌐 **Works offline** - Show cached data when network fails

## 🎓 Next Steps

1. Implement caching on Vehicles screen
2. Implement caching on Work Orders screen
3. Implement caching on Notifications screen
4. Add cache invalidation on logout
5. Test with slow 3G to verify smooth experience
