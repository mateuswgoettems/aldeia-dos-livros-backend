import { BaseEntity, Column, PrimaryGeneratedColumn, Entity, UpdateDateColumn, CreateDateColumn, DeleteDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';

@Entity('operador')
export class Operador extends BaseEntity{
    @PrimaryGeneratedColumn('increment')
    id: number;

    @Column({})
    nome_usuario: string;

    @Column({})
    nome_completo: string;

    @Column({})
    senha: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @DeleteDateColumn()
    deletedAt: Date;
}
