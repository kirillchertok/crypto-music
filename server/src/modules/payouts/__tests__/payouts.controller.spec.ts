import { Test, TestingModule } from '@nestjs/testing';
import { PayoutsController } from '../payouts.controller';
import { PayoutsService } from '../payouts.service';

describe('PayoutsController', () => {
  let controller: PayoutsController;

  const mockPayoutsService = {
    getEligibleUsers: jest.fn(),
    initiate: jest.fn(),
    confirm: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PayoutsController],
      providers: [{ provide: PayoutsService, useValue: mockPayoutsService }],
    }).compile();

    controller = module.get<PayoutsController>(PayoutsController);
    jest.clearAllMocks();
  });

  it('должен вернуть eligible пользователей', async () => {
    mockPayoutsService.getEligibleUsers.mockResolvedValue([{ userId: 'u1' }]);

    const result = await controller.getEligible(100);

    expect(result).toEqual([{ userId: 'u1' }]);
  });

  it('должен инициировать выплату', async () => {
    mockPayoutsService.initiate.mockResolvedValue({ totalAmount: 100 });

    const result = await controller.initiate({ id: 'admin-1' } as never, {
      userIds: ['u1'],
    });

    expect(result).toEqual({ totalAmount: 100 });
    expect(mockPayoutsService.initiate).toHaveBeenCalledWith('admin-1', ['u1']);
  });

  it('должен подтверждать выплату', async () => {
    mockPayoutsService.confirm.mockResolvedValue({ message: 'ok' });

    const result = await controller.confirm({ id: 'admin-1' } as never, {
      txSignature: 'tx-1',
      payoutRequestId: '550e8400-e29b-41d4-a716-446655440000',
    });

    expect(result).toEqual({ message: 'ok' });
    expect(mockPayoutsService.confirm).toHaveBeenCalledWith(
      'admin-1',
      'tx-1',
      '550e8400-e29b-41d4-a716-446655440000',
    );
  });
});
