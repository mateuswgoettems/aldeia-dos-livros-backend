import { Emprestimo } from 'src/emprestimo/entities/emprestimo.entity';
import { Operador } from 'src/operador/entities/operador.entity';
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

@Entity('devolucao')
export class Devolucao extends BaseEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({
    type: 'date',
    nullable: false,
  })
  data_devolucao: Date;

  @Column({
    type: 'timestamp',
    nullable: false,
  })
  hora_devolucao: string;

  @ManyToOne((type) => Emprestimo, (emprestimo) => emprestimo.id)
  emprestimo: Emprestimo;

  @ManyToOne((type) => Operador, (operador) => operador.id)
  operador: Operador;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}
