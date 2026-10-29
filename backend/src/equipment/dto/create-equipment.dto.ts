import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CreateEquipmentDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNumber()
  areaId: number;
}
