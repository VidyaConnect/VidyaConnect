'use client'

import { useEffect, useState } from 'react'
import RolePortalChrome from '@/components/RolePortalChrome'
import ProfileView from '@/features/profile/components/ProfileView'
import ProfileEditForm from '@/features/profile/components/ProfileEditForm'
import ChangePasswordForm from '@/features/profile/components/ChangePasswordForm'
import {
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
} from '@/features/profile/services/profileService'
import type { UserProfile } from '@/features/profile/types/profile.types'

export default function SchoolAdminProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getMyProfile('school-admin')
      .then(setProfile)
      .catch((e) =>
        setError(
          e instanceof Error ? e.message : 'Could not load profile.'
        )
      )
      .finally(() => setLoading(false))
  }, [])

  const handleSaveProfile = async (
    updatedFields: Record<string, string>
  ) => {
    setSaving(true)

    try {
      const updated = await updateMyProfile(
        'school-admin',
        updatedFields
      )

      setProfile(updated)
      setIsEditing(false)
    } catch (e) {
      alert(
        e instanceof Error ? e.message : 'Could not save your changes.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async (payload: {
    currentPassword: string
    newPassword: string
  }) => {
    setPasswordSaving(true)

    try {
      const result = await changeMyPassword('school-admin', payload)

      if (result.success) {
        setIsChangingPassword(false)
      }

      alert(result.message)
    } catch (e) {
      alert(
        e instanceof Error ? e.message : 'Could not change password.'
      )
    } finally {
      setPasswordSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <RolePortalChrome userRole="school-admin" />

      <main className="p-6">
        {loading ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <p className="text-sm text-[#6b7280]">
              Loading profile...
            </p>
          </div>
        ) : error || !profile ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <p className="text-sm font-semibold text-[#dc2626]">
              {error || 'Profile not available.'}
            </p>
          </div>
        ) : (
          <ProfileView
            profile={profile}
            onEditProfile={() => setIsEditing(true)}
            onChangePassword={() => setIsChangingPassword(true)}
          />
        )}
      </main>

      {isEditing && profile && (
        <ProfileEditForm
          profile={profile}
          onSave={handleSaveProfile}
          onCancel={() => setIsEditing(false)}
          saving={saving}
        />
      )}

      {isChangingPassword && (
        <ChangePasswordForm
          onSave={handleChangePassword}
          onCancel={() => setIsChangingPassword(false)}
          saving={passwordSaving}
        />
      )}
    </div>
  )
}