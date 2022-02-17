import { Publicacao } from 'src/publicacao/entities/publicacao.entity';
import {
  BaseEntity,
  Column,
  Entity,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  PrimaryGeneratedColumn,
  ManyToOne,
  ManyToMany,
} from 'typeorm';

@Entity('autor')
export class Autor extends BaseEntity {
  @PrimaryGeneratedColumn('increment')
  @ManyToMany(() => Publicacao)
  id: number;

  @Column({
    type: 'varchar',
    nullable: false,
    length: 60,
  })
  name: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}
