import { Autor } from 'src/autor/entities/autor.entity';
import { Publicacao } from 'src/publicacao/entities/publicacao.entity';
import { BaseEntity, Column, Unique, Entity, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, PrimaryGeneratedColumn, ManyToOne } from 'typeorm';

@Entity('publicacao_autor')
export class PublicacaoAutor extends BaseEntity {
    @PrimaryGeneratedColumn('increment')
    id: number

    @ManyToOne(type => Autor, autor => autor.id)
    autor: number

    @ManyToOne(type => Publicacao, publicacao => publicacao.id)
    publicacao: number

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @DeleteDateColumn()
    deletedAt: Date;
}
