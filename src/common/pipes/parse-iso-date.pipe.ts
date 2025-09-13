import { BadRequestException, PipeTransform } from '@nestjs/common';

export class ParseISODatePipe implements PipeTransform<string, Date> {
  constructor(private readonly paramName?: string) {}

  transform(value: string): Date {
    if (!value) {
      throw new BadRequestException(
        `${this.paramName ?? 'date'} é obrigatório (ISO 8601, ex: 2025-09-13 ou 2025-09-13T00:00:00Z)`,
      );
    }
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) {
      throw new BadRequestException(
        `Valor inválido para ${this.paramName ?? 'date'}: "${value}". Use ISO 8601.`,
      );
    }
    return d;
  }
}
