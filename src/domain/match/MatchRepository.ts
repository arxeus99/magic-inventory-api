import { Match } from "./Match";

export interface MatchRepository {
  findById(id: string): Promise<Match | null>;
  findByCode(code: string): Promise<Match | null>;
  save(match: Match): Promise<Match>;
}
