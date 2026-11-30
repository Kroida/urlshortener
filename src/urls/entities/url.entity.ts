import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('urls')
@Index('uq_urls_short_code', ['shortCode'], { unique: true })
export class Url {
  // BIGINT é representado como string para preservar a precisão do identificador.
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id!: string;

  @Column({ name: 'original_url', type: 'text' })
  originalUrl!: string;

  // A collation diferencia letras maiúsculas e minúsculas nos códigos.
  @Column({ name: 'short_code', type: 'varchar', length: 10, charset: 'ascii', collation: 'ascii_bin' })
  shortCode!: string;

  @Column({ type: 'int', unsigned: true, default: 0 })
  clicks!: number;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' })
  createdAt!: Date;
}
