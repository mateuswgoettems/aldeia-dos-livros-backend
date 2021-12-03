import { BaseEntity, Column, PrimaryGeneratedColumn, Entity, UpdateDateColumn, CreateDateColumn, DeleteDateColumn, ManyToOne, JoinColumn, OneToMany, Unique } from 'typeorm';

@Unique(['email'])
@Entity('operador')
export class Operador extends BaseEntity{
    @PrimaryGeneratedColumn('increment')
    id: number;

    @Column({
        type: 'varchar',
        length: 80,
        nullable: false
    })
    email: string;

    @Column({
        length: 20, 
        type: 'varchar'
    })
    nome_usuario: string;

    @Column({
        length: 60,
        type: 'varchar'
    })
    nome_completo: string;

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

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @DeleteDateColumn()
    deletedAt: Date;
}
