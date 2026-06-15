import { Test, TestingModule } from '@nestjs/testing';
import { UserBalanceController } from '../user-balance.controller';
import { UserBalanceService } from '../user-balance.service';

describe('UserBalanceController', () => {
  let controller: UserBalanceController;

  const mockUserBalanceService = {
    getMyBalance: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserBalanceController],
      providers: [
        {
          provide: UserBalanceService,
          useValue: mockUserBalanceService,
        },
      ],
    }).compile();

    controller = module.get<UserBalanceController>(UserBalanceController);
    jest.clearAllMocks();
  });

  it('должен вернуть баланс текущего пользователя', async () => {
    const balance = {
      userId: 'user-1',
      totalEarned: 5,
      totalPaid: 0,
      availableBalance: 5,
    };

    mockUserBalanceService.getMyBalance.mockResolvedValue(balance);

    const result = await controller.getMyBalance({ id: 'user-1' } as never);

    expect(result).toEqual(balance);
    expect(mockUserBalanceService.getMyBalance).toHaveBeenCalledWith('user-1');
  });
});
