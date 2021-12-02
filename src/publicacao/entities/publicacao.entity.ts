import { Autor } from 'src/autor/entities/autor.entity';
import { TipoPublicacao } from 'src/tipo-publicacao/entities/tipo-publicacao.entity';
import { BaseEntity, Column, Unique, Entity, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, PrimaryGeneratedColumn, ManyToOne, ManyToMany } from 'typeorm';

@Entity('publicacao')
export class Publicacao extends BaseEntity{
    @PrimaryGeneratedColumn('increment')
    @ManyToMany(() => Autor)
    id: number;

    @Column({
        type: 'varchar',
        nullable: false,
        length: 50
    })
    titulo: string;

    @Column({
        type: 'int',
        nullable: false
    })
    ano_publicacao: number;

    @Column({
        type: 'varchar',
        length: 17,
        nullable: true
    })
    isbn: string;

    @Column({
        type: 'varchar',
        length: 30,
        nullable: true
    })
    editora: string;

    @Column({
        length: 10,
        type: 'varchar',
        nullable: true
    })
    edicao: string;

    @ManyToOne(type => TipoPublicacao, tipoPublicacao => tipoPublicacao.id)
    tipo_publicacao: TipoPublicacao;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @DeleteDateColumn()
    deletedAt: Date;
}
