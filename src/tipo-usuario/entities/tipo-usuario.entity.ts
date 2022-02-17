import { Usuario } from '../../usuario/entities/usuario.entity';
import {
  BaseEntity,
  Column,
  PrimaryGeneratedColumn,
  Entity,
  UpdateDateColumn,
  CreateDateColumn,
  DeleteDateColumn,
  OneToMany,
} from 'typeorm';

@Entity('tipo_usuario')
export class TipoUsuario extends BaseEntity {
  @PrimaryGeneratedColumn('increment')
  @OneToMany(() => Usuario, (usuario) => usuario.tipo_usuario)
  id: number;

  @Column({
    type: 'varchar',
    nullable: false,
    length: 30,
  })
  descricao: string;

  @Column({
    type: 'int',
    default: 0,
  })
  qtd_dias_emprestimo: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}
