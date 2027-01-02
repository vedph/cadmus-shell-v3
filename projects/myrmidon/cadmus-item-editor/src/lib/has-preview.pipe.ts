import { Pipe, PipeTransform } from '@angular/core';
import { Part } from '@myrmidon/cadmus-core';

/**
 * A pipe used locally in the item editor to determine whether
 * any of its parts can be previewed. To this end, this pipe requires
 * the part plus the list of available renderers keys and flatteners
 * keys. When the part is a base text, it is checked against flatteners
 * and renderers; else, it is checked against renderers only.
 * Ideally, a text part should have a flattener, while any other part
 * should have a renderer. When there is no flattener, we fallback
 * to the renderer if any.
 *
 * A layer part is checked against the key of its fragments, equal to its type
 * ID and role ID separated by a colon. When the role ID also has its own role
 * (e.g. `fr.it.vedph.comment:scholarly`), this can be omitted in the key.
 * For any other part, the role is not relevant.
 */
@Pipe({ name: 'hasPreview' })
export class HasPreviewPipe implements PipeTransform {
  /**
   * Transform the received part into a boolean value telling whether
   * that part can be previewed or not.
   *
   * @param value The part.
   * @param rKeys The list of available renderers keys.
   * @param fKeys The list of available flatteners keys.
   * @returns True if preview available; else false.
   */
  transform(
    value: Pick<Part, 'typeId' | 'roleId'> | undefined | null,
    rKeys: string[] | undefined | null,
    fKeys: string[] | undefined | null
  ): boolean {
    if (!value) {
      return false;
    }
    if (value.roleId?.startsWith('fr.')) {
      const key = `${value.typeId}:${value.roleId}`;
      const frKey = `${value.typeId}:${value.roleId.split(':')[0]}`;
      return !!rKeys?.some((k) => k === key || k === frKey);
    }
    return (
      !!rKeys?.includes(value.typeId) ||
      (value.roleId === 'base-text' && !!fKeys?.includes(value.typeId))
    );
  }
}
