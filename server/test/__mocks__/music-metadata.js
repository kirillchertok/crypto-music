module.exports = {
  parseFile: jest.fn().mockResolvedValue({
    format: { duration: 180 },
    common: { title: 'Test Track' },
  }),
  parseStream: jest.fn(),
  parseBuffer: jest.fn(),
};
