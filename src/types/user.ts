export interface User {
  id: string
  name: string
  avatar: string
}

export interface Contact extends User {
  // Additional contact-specific fields can be added here
}
