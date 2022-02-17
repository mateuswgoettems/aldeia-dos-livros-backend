import { Publicacao } from 'src/publicacao/entities/publicacao.entity';
import {
  BaseEntity,
  Column,
  Entity,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  PrimaryGeneratedColumn,
  OneToMany,
} from 'typeorm';

@Entity('tipo_publicacao')
export class TipoPublicacao extends BaseEntity {
  @PrimaryGeneratedColumn('increment')
  @OneToMany((type) => Publicacao, (publicacao) => publicacao.tipo_publicacao)
  id: number;

  @Column({
    length: 50,
    nullable: false,
    type: 'varchar',
  })
  descricao: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}
