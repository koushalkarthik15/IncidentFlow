import mongoose from 'mongoose';

export const connected = () => mongoose.connection.readyState === 1;
export const connect = (uri: string) =>
  mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
export const disconnect = () => mongoose.disconnect();
