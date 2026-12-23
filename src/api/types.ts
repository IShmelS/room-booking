export type Room = { id: string; name: string };

export type Office = {
  id: string;
  name: string;
  rooms: Room[];
  timeZone: string;                             // UTC+4 for both offices in the mock
  workingHours: { start: string; end: string }; // HH:mm, 09:00 and 18:00 for both offices in the mock
};

export type Booking = {
  id: string;
  roomId: string;
  date: string;  // YYYY-MM-DD
  start: string; // HH:mm
  end: string;   // HH:mm
  title?: string;
};

export type CreateBookingBody = Omit<Booking, 'id'>;
export type UpdateBookingBody = Partial<CreateBookingBody>; // only the changed fields

export type ApiError = {
  code: 'VALIDATION' | 'CONFLICT' | 'NOT_FOUND' | 'READ_ONLY' | 'INTERNAL';
  message: string; // the UI does not show it
};
