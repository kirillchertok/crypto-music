const mockSharpInstance = {
  metadata: jest.fn().mockResolvedValue({ width: 1000, height: 1000, format: 'jpeg' }),
  resize: jest.fn().mockReturnThis(),
  jpeg: jest.fn().mockReturnThis(),
  png: jest.fn().mockReturnThis(),
  toFile: jest.fn().mockResolvedValue(undefined),
  toBuffer: jest.fn().mockResolvedValue(Buffer.from('')),
};

const mockSharp = jest.fn().mockReturnValue(mockSharpInstance);
mockSharp.cache = jest.fn();
mockSharp.concurrency = jest.fn();
mockSharp.simd = jest.fn();

module.exports = mockSharp;
