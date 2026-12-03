export type Profile = {
  id: string;
  name: string;
  age: number;
  bio: string;
  photoURL: string | null;
  banned: boolean;
};

export type Match = {
  id: string;
  users: string[];
  blocked: boolean;
  lastMessage: { text: string; senderId: string } | null;
  updatedAt: Date | null;
};

export type ChatMessage = {
  id: string;
  senderId: string;
  text: string;
  createdAt: Date;
  /** True until the server has confirmed the write. */
  pending: boolean;
};
