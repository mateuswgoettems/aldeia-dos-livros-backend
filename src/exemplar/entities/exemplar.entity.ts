import { Emprestimo } from 'src/emprestimo/entities/emprestimo.entity';
import { Publicacao } from 'src/publicacao/entities/publicacao.entity';
import {
  BaseEntity,
  Column,
  PrimaryGeneratedColumn,
  Entity,
  UpdateDateColumn,
  CreateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';

@Entity('exemplar')
export class Exemplar extends BaseEntity {
  @PrimaryGeneratedColumn('increment')
  @OneToMany((type) => Emprestimo, (emprestimo) => emprestimo.id)
  id: number;

  @Column({
    type: 'varchar',
    length: 15,
    nullable: false,
  })
  status: string;

  @ManyToOne((type) => Publicacao, (publicacao) => publicacao.id)
  publicacao: Publicacao;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}
