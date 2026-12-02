import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { EMAIL_MAX_LENGTH, PASSWORD_MAX_LENGTH } from '../../common/validation/auth-rules';

export class SignInDto {
  /** @example "jane@example.com" */
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'Email must be a valid email address' })
  @MaxLength(EMAIL_MAX_LENGTH)
  email: string;

  // Sign-in only checks presence: the strength rules belong to sign-up, and
  // repeating them here would tell an attacker which passwords cannot exist.
  /** @example "Str0ng!Pass" */
  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  @MaxLength(PASSWORD_MAX_LENGTH)
  password: string;
}
