import { Usuario } from 'src/usuario/entities/usuario.entity';
import { BaseEntity, Column, PrimaryGeneratedColumn, Entity, Unique, UpdateDateColumn, CreateDateColumn, DeleteDateColumn, OneToMany } from 'typeorm';

@Entity('tipo_usuario')
export class TipoUsuario extends BaseEntity { 
    @PrimaryGeneratedColumn('increment')
    @OneToMany(type=> Usuario, usuario => usuario.tipo_usuario)
    id: number;

    @Column({
        type: 'varchar',
        nullable: false,
        length: 30
    })
    descricao: string;

    @Column({
        type: 'int',
        nullable: false
    })
    qtd_dias_emprestimo: number;

    @Column({
        type: 'int',
        nullable: false
    })
    qtd_publicacoes: number;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @DeleteDateColumn()
    deletedAt: Date;
}
