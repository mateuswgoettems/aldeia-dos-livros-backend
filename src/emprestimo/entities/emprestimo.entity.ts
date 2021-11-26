import { Exemplar } from 'src/exemplar/entities/exemplar.entity';
import { Operador } from 'src/operador/entities/operador.entity';
import { Usuario } from 'src/usuario/entities/usuario.entity';
import { BaseEntity, Column, PrimaryGeneratedColumn, Entity, UpdateDateColumn, CreateDateColumn, DeleteDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';

@Entity('emprestimo')
export class Emprestimo extends BaseEntity{
    @PrimaryGeneratedColumn('increment')
    id: number;

    @Column({
        type: 'timestamp without time zone',
        nullable: false,
    })
    hora_data_emprestimo: Date;

    @Column({
        type: 'date',
        nullable: false
    })
    data_prevista_devolucao: Date;

    @ManyToOne(type => Operador, operador => operador.id)
    operador: number;

    @ManyToOne(type => Exemplar, exemplar => exemplar.id)
    exemplar: number;

    @ManyToOne(type => Usuario, usuario => usuario.id)
    usuario: number;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @DeleteDateColumn()
    deletedAt: Date;
}
