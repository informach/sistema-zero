import { createConversationBroadcastRoutes } from '@/server/conversation-broadcasts'
import { gatewayFetch } from '@/server/gateway'
export const { GET, POST } = createConversationBroadcastRoutes({ fetch: gatewayFetch })
