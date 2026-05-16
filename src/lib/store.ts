import { create } from 'zustand'

export type Page = 
  | 'login' 
  | 'verify-code' 
  | 'dashboard' 
  | 'family-tree' 
  | 'profile' 
  | 'member-detail'
  | 'forum' 
  | 'events' 
  | 'chat' 
  | 'albums' 
  | 'admin' 
  | 'notifications'
  | 'settings'

interface AppState {
  currentPage: Page
  selectedMemberId: string | null
  selectedUserId: string | null
  selectedAlbumId: string | null
  selectedEventId: string | null
  selectedChatId: string | null
  sidebarOpen: boolean
  searchQuery: string
  
  navigate: (page: Page) => void
  selectMember: (id: string) => void
  selectUser: (id: string) => void
  selectAlbum: (id: string) => void
  selectEvent: (id: string) => void
  selectChat: (id: string) => void
  toggleSidebar: () => void
  setSearchQuery: (q: string) => void
}

export const useAppStore = create<AppState>((set) => ({
  currentPage: 'login',
  selectedMemberId: null,
  selectedUserId: null,
  selectedAlbumId: null,
  selectedEventId: null,
  selectedChatId: null,
  sidebarOpen: false,
  searchQuery: '',

  navigate: (page) => set({ currentPage: page, sidebarOpen: false }),
  selectMember: (id) => set({ selectedMemberId: id, currentPage: 'member-detail' }),
  selectUser: (id) => set({ selectedUserId: id, currentPage: 'profile' }),
  selectAlbum: (id) => set({ selectedAlbumId: id, currentPage: 'albums' }),
  selectEvent: (id) => set({ selectedEventId: id, currentPage: 'events' }),
  selectChat: (id) => set({ selectedChatId: id, currentPage: 'chat' }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSearchQuery: (q) => set({ searchQuery: q }),
}))
