import { UserDocument } from '../schemas/user.schema';

/** The only user shape that ever leaves the API — never includes the password hash. */
export class UserResponseDto {
  /** @example "665f1c2e8b3a4c0012345678" */
  id: string;

  /** @example "jane@example.com" */
  email: string;

  /** @example "Jane Doe" */
  name: string;

  createdAt: Date;

  static fromDocument(user: UserDocument): UserResponseDto {
    const dto = new UserResponseDto();
    dto.id = user.id;
    dto.email = user.email;
    dto.name = user.name;
    dto.createdAt = user.createdAt;
    return dto;
  }
}
