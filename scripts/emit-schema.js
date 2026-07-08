"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const graphql_1 = require("@nestjs/graphql");
const graphql_2 = require("graphql");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const auth_resolver_1 = require("../src/auth/presentation/auth.resolver");
const author_resolver_1 = require("../src/author/presentation/author.resolver");
const copy_resolver_1 = require("../src/copy/presentation/copy.resolver");
const loan_resolver_1 = require("../src/loan/presentation/loan.resolver");
const operator_resolver_1 = require("../src/operator/presentation/operator.resolver");
const publication_type_resolver_1 = require("../src/publication-type/presentation/publication-type.resolver");
const publication_resolver_1 = require("../src/publication/presentation/publication.resolver");
const return_resolver_1 = require("../src/return/presentation/return.resolver");
const stats_resolver_1 = require("../src/stats/presentation/stats.resolver");
const user_resolver_1 = require("../src/user/presentation/user.resolver");
const GENERATED_BANNER = `# ------------------------------------------------------
# THIS FILE WAS AUTOMATICALLY GENERATED (DO NOT MODIFY)
# ------------------------------------------------------

`;
async function main() {
    const app = await core_1.NestFactory.create(graphql_1.GraphQLSchemaBuilderModule, {
        logger: false,
    });
    await app.init();
    const factory = app.get(graphql_1.GraphQLSchemaFactory);
    const schema = await factory.create([
        auth_resolver_1.AuthResolver,
        author_resolver_1.AuthorResolver,
        copy_resolver_1.CopyResolver,
        loan_resolver_1.LoanResolver,
        operator_resolver_1.OperatorResolver,
        publication_type_resolver_1.PublicationTypeResolver,
        publication_resolver_1.PublicationResolver,
        return_resolver_1.ReturnResolver,
        stats_resolver_1.StatsResolver,
        user_resolver_1.UserResolver,
    ]);
    const target = (0, node_path_1.join)(process.cwd(), 'src/schema.gql');
    (0, node_fs_1.writeFileSync)(target, GENERATED_BANNER + (0, graphql_2.printSchema)((0, graphql_2.lexicographicSortSchema)(schema)));
    console.log(`Schema written to ${target}`);
    await app.close();
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
//# sourceMappingURL=emit-schema.js.map