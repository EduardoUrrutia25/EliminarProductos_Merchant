import { Test, TestingModule } from '@nestjs/testing';
import { VtexController } from './vtex.controller';

describe('VtexController', () => {
  let controller: VtexController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VtexController],
    }).compile();

    controller = module.get<VtexController>(VtexController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
