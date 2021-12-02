import { BaseEntity, Column, PrimaryGeneratedColumn, Entity, UpdateDateColumn, CreateDateColumn, DeleteDateColumn, ManyToOne, OneToMany } from 'typeorm';
import { TipoUsuario } from '../../tipo-usuario/entities/tipo-usuario.entity';


@Entity('usuarios')
export class Usuario extends BaseEntity {
    @PrimaryGeneratedColumn('increment')
    // @OneToMany()
    id: number;

    @Column({
        type: 'varchar',
        length: 14,
        nullable: false,
        unique: true
    })
    cpf: string;

    @Column({
        type: 'varchar',
        length: 10,
        nullable: false,
        unique: true
    })
    matricula: string;

    @Column({
        nullable: false,
        type: 'varchar',
        length: 20
    })
    papel: string;

    @Column({
        type: 'boolean',
        nullable: false,
        default: true
    })
    ativo: boolean;

    @Column({
        type: 'varchar',
        length: 60,
        nullable: false
    })
    nome_completo: string;

    @Column({
        type: 'varchar',
        length: 20,
        nullable: false,
        unique: true
    })
    usuario: string;

    @Column({
        type: 'varchar',
        length: 64,
        nullable: false
    })
    senha: string;

    @Column({
        type: 'varchar',
        length: 64,
        nullable: false
    })
    confirmacao_senha: string;

    @Column({
        nullable: false,
        type: 'varchar'
    })
    salt: string;

    @Column({
        nullable: true,
        type: 'varchar',
        length: 64
    })
    confirmationToken: string;

    @Column({
        nullable: true,
        type: 'varchar',
        length: 64
    })
    recoverToken: string;

    @Column({
        type: 'varchar',
        length: 50,
        nullable: false
    })
    profissao: string;

    @Column({
        type: 'varchar',
        length: 2,
        nullable: false
    })
    sexo: string;

    @Column({
        type: 'varchar',
        length: 50,
        nullable: false
    })
    logradouro: string;

    @Column({
        type: 'int',
        nullable: false
    })
    numero: number;

    @Column({
        type: 'varchar',
        length: 30,
        nullable: false
    })
    bairro: string;

    @Column({
        type: 'varchar',
        length: 2,
        nullable: false
    })
    UF: string

    @Column({
        type: 'varchar',
        length: 13,
        nullable: false
    })
    telefone: string

    @Column({
        type: 'varchar',
        length: 80,
        nullable: false,
        unique: true
    })
    email: string;

    /* Chave Estrangeira */
    @ManyToOne(type => TipoUsuario, tipoUsuario => tipoUsuario.id)
    tipo_usuario: TipoUsuario;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @DeleteDateColumn()
    deletedAt: Date;
}
