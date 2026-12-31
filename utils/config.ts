export const config = {
  baseUrl: (process.env.BOOKER_BASE_URL ?? 'https://restful-booker.herokuapp.com').replace(/\/$/, ''),
  credentials: {
    username: process.env.BOOKER_USERNAME ?? 'admin',
    password: process.env.BOOKER_PASSWORD ?? 'password123',
  },
};
