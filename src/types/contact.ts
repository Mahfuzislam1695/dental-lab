/** A message sent through the public contact form. */
export interface ContactMessage {
  _id: string;
  name: string;
  emailAddress: string;
  subject: string;
  message: string;
  createdAt: string;
}
