import React from 'react';

import { orgAvatarUrl } from '../../utils/urls';

export default class OrgAvatar extends React.Component {
    render() {
        const orgId = this.props.orgId;
        const avatarSrc = orgAvatarUrl(orgId);

        return (
            <div className="OrgAvatar">
                <img src={ avatarSrc }/>
            </div>
        );
    }
}
